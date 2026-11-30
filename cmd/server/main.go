package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"gitlab-code-scan/internal/config"
	"gitlab-code-scan/internal/handlers"
	"gitlab-code-scan/internal/repository"

	"github.com/gin-contrib/sessions"
	"github.com/gin-contrib/sessions/cookie"
	"github.com/gin-gonic/gin"
)

func main() {
	config.Load()

	repository.InitDB(config.DatabaseDSN)
	
	if err := repository.InitRedis(config.RedisHost, config.RedisPort, config.RedisPassword); err != nil {
		log.Printf("Warning: Redis initialization failed: %v", err)
	}

	gin.SetMode(gin.ReleaseMode)
	r := gin.Default()

	// Setup Sessions
	store := cookie.NewStore(config.SessionKey)
	r.Use(sessions.Sessions("gitlab-scan-session", store))

	// ── Static files with HTTP cache headers (7-day browser cache) ────────────
	staticGroup := r.Group("/static")
	staticGroup.Use(func(c *gin.Context) {
		c.Header("Cache-Control", "public, max-age=604800, immutable")
		c.Header("Expires", time.Now().Add(7*24*time.Hour).UTC().Format(http.TimeFormat))
		c.Next()
	})
	staticGroup.Static("/", "./web/static")

	// Auth routes
	auth := r.Group("/auth")
	{
		auth.GET("/login", handlers.LoginHandler)
		auth.GET("/callback", handlers.CallbackHandler)
		auth.GET("/logout", handlers.LogoutHandler)
		auth.GET("/me", handlers.CurrentUserHandler)
	}

	api := r.Group("/api")
	api.Use(handlers.RequireAuth())
	{
		api.GET("/groups", handlers.ListGroupsHandler)
		api.GET("/groups/:id/projects", handlers.ListGroupProjectsHandler)
		api.POST("/scan", handlers.ScanHandler)
		api.GET("/scan/:id", handlers.JobStatusHandler)
		api.POST("/export", handlers.ExportPDFHandler)
		
		// New report endpoints
		api.POST("/reports/commits", handlers.ReportCommitsHandler)
		api.POST("/reports/compare", handlers.ReportCompareHandler)
		api.POST("/reports/commits/export", handlers.ExportCommitsHandler)
		api.POST("/reports/compare/export", handlers.ExportCompareHandler)
	}

	// ── Serve Angular SPA (if built) or fallback to legacy web ────────────────
	distDir := "./frontend/dist/frontend/browser"
	if _, err := os.Stat(distDir); err == nil {
		r.Static("/images", distDir+"/images")
		r.StaticFile("/favicon.ico", distDir+"/favicon.ico")

		// SPA catch-all for Angular routes and assets
		r.NoRoute(func(c *gin.Context) {
			path := c.Request.URL.Path
			if strings.HasPrefix(path, "/api/") || path == "/api" || strings.HasPrefix(path, "/auth/") || path == "/auth" {
				c.JSON(http.StatusNotFound, gin.H{"error": "Endpoint not found"})
				return
			}
			filePath := filepath.Join(distDir, filepath.Clean(path))
			if info, err := os.Stat(filePath); err == nil && !info.IsDir() {
				c.File(filePath)
				return
			}
			c.File(filepath.Join(distDir, "index.html"))
		})
	} else {
		r.GET("/favicon.ico", func(c *gin.Context) {
			c.Status(http.StatusNoContent)
		})
		r.LoadHTMLGlob("web/templates/*")
		r.GET("/", func(c *gin.Context) {
			c.HTML(200, "index.html", nil)
		})
	}

	log.Println("Server starting on :5050")
	if err := r.Run(":5050"); err != nil {
		log.Fatal(err)
	}
}


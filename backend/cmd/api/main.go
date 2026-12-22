package main

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	availabilityhttpapi "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/adapters/httpapi"
	availabilityapplication "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/application"
	bookinghttpapi "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/adapters/httpapi"
	bookingmemory "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/adapters/memory"
	bookingapplication "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/application"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/health/adapters/httpapi"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/health/application"
	meetingtypehttpapi "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/adapters/httpapi"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/adapters/memory"
	meetingtypeapplication "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/application"
)

func main() {
	if err := run(); err != nil {
		slog.Error("API server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	address := os.Getenv("API_ADDR")
	if address == "" {
		address = "127.0.0.1:8080"
	}
	if port := os.Getenv("PORT"); port != "" {
		address = net.JoinHostPort("0.0.0.0", port)
	}

	mux := http.NewServeMux()
	healthService := application.NewHealthService()
	mux.Handle("GET /health", httpapi.NewHealthHandler(healthService))
	meetingTypeService := meetingtypeapplication.NewService(memory.NewMeetingTypeRepository())
	meetingTypeHandler := meetingtypehttpapi.NewMeetingTypeHandler(meetingTypeService)
	bookingRepository := bookingmemory.NewBookingRepository()
	availabilityService, err := availabilityapplication.NewService(
		meetingTypeService,
		bookingRepository,
		time.Now,
	)
	if err != nil {
		return err
	}
	mux.Handle("/api/admin/meeting-types", meetingTypeHandler)
	mux.Handle("/api/meeting-types", meetingTypeHandler)
	mux.Handle("/api/availability", availabilityhttpapi.NewAvailabilityHandler(availabilityService))
	bookingService := bookingapplication.NewService(meetingTypeService, availabilityService, bookingRepository)
	bookingHandler := bookinghttpapi.NewBookingHandler(bookingService)
	mux.Handle("/api/bookings", bookingHandler)
	mux.Handle("/api/admin/bookings", bookingHandler)
	if webDir := os.Getenv("WEB_DIST_DIR"); webDir != "" {
		mux.Handle("/api/", http.NotFoundHandler())
		mux.Handle("/", http.FileServer(http.Dir(webDir)))

		serveIndex := func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, filepath.Join(webDir, "index.html"))
		}
		mux.HandleFunc("GET /admin", serveIndex)
		mux.HandleFunc("GET /admin/{$}", serveIndex)
		mux.HandleFunc("GET /booking", serveIndex)
		mux.HandleFunc("GET /booking/{$}", serveIndex)
	}

	server := &http.Server{
		Addr:              address,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	serverErrors := make(chan error, 1)
	go func() {
		serverErrors <- server.ListenAndServe()
	}()

	shutdownContext, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	select {
	case err := <-serverErrors:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}

		return err
	case <-shutdownContext.Done():
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		if err := server.Shutdown(ctx); err != nil {
			return err
		}

		err := <-serverErrors
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}

		return err
	}
}

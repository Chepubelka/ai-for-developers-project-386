package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	availabilityhttpapi "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/adapters/httpapi"
	availabilitymemory "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/adapters/memory"
	availabilityapplication "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/application"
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

	mux := http.NewServeMux()
	healthService := application.NewHealthService()
	mux.Handle("GET /health", httpapi.NewHealthHandler(healthService))
	meetingTypeService := meetingtypeapplication.NewService(memory.NewMeetingTypeRepository())
	meetingTypeHandler := meetingtypehttpapi.NewMeetingTypeHandler(meetingTypeService)
	availabilityService, err := availabilityapplication.NewService(
		meetingTypeService,
		availabilitymemory.NewBookingReader(),
		time.Now,
	)
	if err != nil {
		return err
	}
	mux.Handle("/api/admin/meeting-types", meetingTypeHandler)
	mux.Handle("/api/meeting-types", meetingTypeHandler)
	mux.Handle("/api/availability", availabilityhttpapi.NewAvailabilityHandler(availabilityService))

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

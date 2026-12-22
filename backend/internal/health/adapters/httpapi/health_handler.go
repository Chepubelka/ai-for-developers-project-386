package httpapi

import (
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/health/ports"
)

type healthResponse struct {
	Status string `json:"status"`
}

func NewHealthHandler(checker ports.HealthChecker) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		health := checker.Check(r.Context())

		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(healthResponse{Status: health.Status}); err != nil {
			slog.Error("write health response", "error", err)
		}
	})
}

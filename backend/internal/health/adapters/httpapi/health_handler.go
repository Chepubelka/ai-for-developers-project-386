package httpapi

import (
	"net/http"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/health/ports"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/httpresponse"
)

type healthResponse struct {
	Status string `json:"status"`
}

func NewHealthHandler(checker ports.HealthChecker) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		health := checker.Check(r.Context())
		httpresponse.WriteJSON(w, http.StatusOK, healthResponse{Status: health.Status})
	})
}

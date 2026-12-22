package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/domain"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/ports"
)

type availabilityProvider interface {
	GetAvailability(context.Context, string) (domain.Availability, error)
}

type availabilityResponse struct {
	TimeZone string                 `json:"timeZone"`
	Dates    []dateAvailabilityItem `json:"dates"`
}

type dateAvailabilityItem struct {
	Date  string     `json:"date"`
	Slots []slotItem `json:"slots"`
}

type slotItem struct {
	StartsAt time.Time `json:"startsAt"`
	EndsAt   time.Time `json:"endsAt"`
}

type errorResponse struct {
	Message string `json:"message"`
}

func NewAvailabilityHandler(service availabilityProvider) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/availability", getAvailability(service))
	return mux
}

func getAvailability(service availabilityProvider) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		meetingTypeID := r.URL.Query().Get("meetingTypeId")
		if meetingTypeID == "" {
			writeJSON(w, http.StatusBadRequest, errorResponse{Message: "Укажите тип встречи."})
			return
		}

		availability, err := service.GetAvailability(r.Context(), meetingTypeID)
		if err != nil {
			if errors.Is(err, ports.ErrMeetingTypeNotFound) {
				writeJSON(w, http.StatusNotFound, errorResponse{Message: "Тип встречи не найден."})
				return
			}
			slog.Error("get availability", "error", err)
			writeJSON(w, http.StatusInternalServerError, errorResponse{Message: "Не удалось загрузить доступные слоты."})
			return
		}

		response := availabilityResponse{
			TimeZone: availability.TimeZone,
			Dates:    make([]dateAvailabilityItem, 0, len(availability.Dates)),
		}
		for _, date := range availability.Dates {
			dateItem := dateAvailabilityItem{
				Date:  date.Date,
				Slots: make([]slotItem, 0, len(date.Slots)),
			}
			for _, slot := range date.Slots {
				dateItem.Slots = append(dateItem.Slots, slotItem{
					StartsAt: slot.StartsAt,
					EndsAt:   slot.EndsAt,
				})
			}
			response.Dates = append(response.Dates, dateItem)
		}
		writeJSON(w, http.StatusOK, response)
	}
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		slog.Error("write JSON response", "error", err)
	}
}

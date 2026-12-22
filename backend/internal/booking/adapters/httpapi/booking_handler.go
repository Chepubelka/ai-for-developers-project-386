package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"time"

	bookingdomain "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/booking/domain"
	meetingtypeports "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/ports"
)

type bookingService interface {
	CreateBooking(context.Context, bookingdomain.CreateRequest) (bookingdomain.Booking, error)
	ListUpcomingBookings(context.Context, time.Time) ([]bookingdomain.Booking, error)
}

type createBookingRequest struct {
	MeetingTypeID string `json:"meetingTypeId"`
	StartsAt      string `json:"startsAt"`
	Name          string `json:"name"`
	Email         string `json:"email"`
}

type bookingResponse struct {
	MeetingTypeID   string    `json:"meetingTypeId"`
	MeetingTypeName string    `json:"meetingTypeName"`
	StartsAt        time.Time `json:"startsAt"`
	EndsAt          time.Time `json:"endsAt"`
	Name            string    `json:"name"`
	Email           string    `json:"email"`
}

type errorResponse struct {
	Code    string            `json:"code,omitempty"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

func NewBookingHandler(service bookingService) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/bookings", createBooking(service))
	mux.HandleFunc("GET /api/admin/bookings", listUpcomingBookings(service))
	return mux
}

func listUpcomingBookings(service bookingService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		bookings, err := service.ListUpcomingBookings(r.Context(), time.Now())
		if err != nil {
			slog.Error("list upcoming bookings", "error", err)
			writeJSON(w, http.StatusInternalServerError, errorResponse{
				Message: "Не удалось загрузить предстоящие записи.",
			})
			return
		}

		response := make([]bookingResponse, 0, len(bookings))
		for _, booking := range bookings {
			response = append(response, bookingResponse{
				MeetingTypeID:   booking.MeetingTypeID,
				MeetingTypeName: booking.MeetingTypeName,
				StartsAt:        booking.StartsAt,
				EndsAt:          booking.EndsAt,
				Name:            booking.Name,
				Email:           booking.Email,
			})
		}
		writeJSON(w, http.StatusOK, response)
	}
}

func createBooking(service bookingService) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var request createBookingRequest
		if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
			writeJSON(w, http.StatusBadRequest, errorResponse{
				Message: "Проверьте данные бронирования.",
			})
			return
		}

		startsAt, err := time.Parse(time.RFC3339, request.StartsAt)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, errorResponse{
				Message: "Укажите время встречи в формате RFC 3339.",
				Fields:  map[string]string{"startsAt": "Укажите корректные дату и время."},
			})
			return
		}

		booking, err := service.CreateBooking(r.Context(), bookingdomain.CreateRequest{
			MeetingTypeID: request.MeetingTypeID,
			StartsAt:      startsAt,
			Name:          request.Name,
			Email:         request.Email,
		})
		if err != nil {
			var validationError bookingdomain.ValidationError
			switch {
			case errors.As(err, &validationError):
				writeJSON(w, http.StatusBadRequest, errorResponse{
					Message: "Проверьте данные гостя и выбранное время.",
					Fields:  validationError.Fields,
				})
			case errors.Is(err, meetingtypeports.ErrMeetingTypeNotFound):
				writeJSON(w, http.StatusNotFound, errorResponse{Message: "Тип встречи не найден."})
			case errors.Is(err, bookingdomain.ErrSlotUnavailable):
				writeJSON(w, http.StatusConflict, errorResponse{
					Code:    "slot_unavailable",
					Message: "Это время уже занято. Обновите список слотов и выберите другое время.",
				})
			default:
				slog.Error("create booking", "error", err)
				writeJSON(w, http.StatusInternalServerError, errorResponse{
					Message: "Не удалось создать бронирование. Попробуйте ещё раз.",
				})
			}
			return
		}

		writeJSON(w, http.StatusCreated, bookingResponse{
			MeetingTypeID:   booking.MeetingTypeID,
			MeetingTypeName: booking.MeetingTypeName,
			StartsAt:        booking.StartsAt,
			EndsAt:          booking.EndsAt,
			Name:            booking.Name,
			Email:           booking.Email,
		})
	}
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		slog.Error("write JSON response", "error", err)
	}
}

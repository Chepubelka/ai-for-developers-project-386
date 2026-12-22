package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/domain"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/ports"
)

type meetingTypeCreator interface {
	Create(context.Context, string, string, string, int) (domain.MeetingType, error)
	List(context.Context) ([]domain.MeetingType, error)
}

type createMeetingTypeRequest struct {
	ID              string `json:"id"`
	Name            string `json:"name"`
	Description     string `json:"description"`
	DurationMinutes int    `json:"durationMinutes"`
}

type meetingTypeResponse struct {
	ID              string `json:"id"`
	Name            string `json:"name"`
	Description     string `json:"description"`
	DurationMinutes int    `json:"durationMinutes"`
}

type errorResponse struct {
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

func NewMeetingTypeHandler(service meetingTypeCreator) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/admin/meeting-types", createMeetingType(service))
	mux.HandleFunc("GET /api/admin/meeting-types", listMeetingTypes(service))
	mux.HandleFunc("GET /api/meeting-types", listMeetingTypes(service))
	return mux
}

func listMeetingTypes(service meetingTypeCreator) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		meetingTypes, err := service.List(r.Context())
		if err != nil {
			slog.Error("list meeting types", "error", err)
			writeJSON(w, http.StatusInternalServerError, errorResponse{Message: "Не удалось загрузить типы встреч."})
			return
		}

		response := make([]meetingTypeResponse, 0, len(meetingTypes))
		for _, meetingType := range meetingTypes {
			response = append(response, toMeetingTypeResponse(meetingType))
		}
		writeJSON(w, http.StatusOK, response)
	}
}

func createMeetingType(service meetingTypeCreator) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var input createMeetingTypeRequest
		decoder := json.NewDecoder(r.Body)
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&input); err != nil {
			writeJSON(w, http.StatusBadRequest, errorResponse{Message: "Тело запроса должно быть корректным JSON."})
			return
		}
		if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
			writeJSON(w, http.StatusBadRequest, errorResponse{Message: "В теле запроса должен быть один JSON-объект."})
			return
		}

		meetingType, err := service.Create(
			r.Context(),
			input.ID,
			input.Name,
			input.Description,
			input.DurationMinutes,
		)
		if err != nil {
			var validationError domain.ValidationError
			if errors.As(err, &validationError) {
				writeJSON(w, http.StatusBadRequest, errorResponse{
					Message: "Исправьте ошибки в выделенных полях.",
					Fields:  validationError.Fields,
				})
				return
			}
			if errors.Is(err, ports.ErrMeetingTypeAlreadyExists) {
				writeJSON(w, http.StatusConflict, errorResponse{
					Message: "Тип встречи с таким идентификатором уже существует.",
					Fields:  map[string]string{"id": "Выберите уникальный идентификатор."},
				})
				return
			}

			slog.Error("create meeting type", "error", err)
			writeJSON(w, http.StatusInternalServerError, errorResponse{Message: "Не удалось создать тип встречи."})
			return
		}

		writeJSON(w, http.StatusCreated, toMeetingTypeResponse(meetingType))
	}
}

func toMeetingTypeResponse(meetingType domain.MeetingType) meetingTypeResponse {
	return meetingTypeResponse{
		ID:              meetingType.ID,
		Name:            meetingType.Name,
		Description:     meetingType.Description,
		DurationMinutes: meetingType.DurationMinutes,
	}
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		slog.Error("write JSON response", "error", err)
	}
}

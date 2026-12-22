package ports

import (
	"context"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/availability/domain"
)

type BookingReader interface {
	List(context.Context) ([]domain.BookingInterval, error)
}

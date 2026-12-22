package ports

import (
	"context"
	"errors"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/domain"
)

var ErrMeetingTypeAlreadyExists = errors.New("meeting type already exists")

type MeetingTypeRepository interface {
	Create(context.Context, domain.MeetingType) error
	List(context.Context) ([]domain.MeetingType, error)
}

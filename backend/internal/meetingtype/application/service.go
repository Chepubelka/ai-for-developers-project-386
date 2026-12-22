package application

import (
	"context"
	"errors"

	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/domain"
	"github.com/Chepubelka/ai-for-developers-project-386/backend/internal/meetingtype/ports"
)

type Service struct {
	repository ports.MeetingTypeRepository
}

func NewService(repository ports.MeetingTypeRepository) *Service {
	return &Service{repository: repository}
}

func (s *Service) Create(
	ctx context.Context,
	id, name, description string,
	durationMinutes int,
) (domain.MeetingType, error) {
	meetingType, err := domain.NewMeetingType(id, name, description, durationMinutes)
	if err != nil {
		return domain.MeetingType{}, err
	}

	if err := s.repository.Create(ctx, meetingType); err != nil {
		if errors.Is(err, ports.ErrMeetingTypeAlreadyExists) {
			return domain.MeetingType{}, ports.ErrMeetingTypeAlreadyExists
		}
		return domain.MeetingType{}, err
	}

	return meetingType, nil
}

func (s *Service) List(ctx context.Context) ([]domain.MeetingType, error) {
	meetingTypes, err := s.repository.List(ctx)
	if err != nil {
		return nil, err
	}
	return meetingTypes, nil
}

func (s *Service) Get(ctx context.Context, id string) (domain.MeetingType, error) {
	return s.repository.Get(ctx, id)
}

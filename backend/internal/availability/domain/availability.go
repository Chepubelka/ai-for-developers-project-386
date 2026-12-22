package domain

import "github.com/Chepubelka/ai-for-developers-project-386/backend/internal/calendar"

const TimeZone = "Europe/Moscow"

type Slot struct {
	calendar.Interval
}

type DateAvailability struct {
	Date  string
	Slots []Slot
}

type Availability struct {
	TimeZone string
	Dates    []DateAvailability
}

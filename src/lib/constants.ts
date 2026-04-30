export type UserType = 'student' | 'professional';

export const EVENT_TYPES = {
  student: [
    { label: 'Exam', color: 'bg-[#D66567]' },
    { label: 'Assignment', color: 'bg-[#F19A5C]' },
    { label: 'Class', color: 'bg-[#52C1A3]' },
    { label: 'Study Session', color: 'bg-[#006D5B]' },
  ],
  professional: [
    { label: 'Meeting', color: 'bg-[#006D5B]' },
    { label: 'Deadline', color: 'bg-[#D66567]' },
    { label: 'Sprint', color: 'bg-[#52C1A3]' },
    { label: 'Review', color: 'bg-[#F19A5C]' },
  ],
};

export const TASK_CATEGORIES = {
  student: ['Assignment', 'Project', 'Revision', 'Exam Prep', 'Other'],
  professional: ['Feature', 'Bug', 'Meeting', 'Research', 'Other'],
};

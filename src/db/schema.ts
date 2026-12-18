import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const people = sqliteTable('people', {
  id: text('id').primaryKey(),
  type: text('type').notNull(), // 'talyp' | 'mugallym' | 'gutaran' | 'isgar'
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  fatherName: text('father_name'),
  photoUrl: text('photo_url').notNull(),
  course: integer('course'),
  groupName: text('group_name').notNull(),
  faculty: text('faculty').notNull(),
  university: text('university').notNull(),
  academicTitle: text('academic_title'),
  graduationYear: integer('graduation_year'),
  graduationAcademicYear: text('graduation_academic_year'),
  currentWorkplace: text('current_workplace'),
  isResearcher: integer('is_researcher').notNull().default(0),
  researchStatus: text('research_status'),
  scientificDegree: text('scientific_degree'),
  researchTopic: text('research_topic'),
  researchResults: text('research_results'),
  publicationsCount: integer('publications_count').notNull().default(0),
  patentsCount: integer('patents_count').notNull().default(0),
  bio: text('bio'),
  email: text('email'),
  phone: text('phone'),
  points: integer('points').notNull().default(0),
  goldMedals: integer('gold_medals').notNull().default(0),
  silverMedals: integer('silver_medals').notNull().default(0),
  bronzeMedals: integer('bronze_medals').notNull().default(0),
  totalAwards: integer('total_awards').notNull().default(0),
  createdAt: text('created_at').notNull(),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
});

export const faculties = sqliteTable('faculties', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shortCode: text('short_code'),
  description: text('description'),
});

export const competitions = sqliteTable('competitions', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  level: text('level').notNull(),
  date: text('date').notNull(),
  format: text('format').notNull(),
  category: text('category').notNull(),
  location: text('location').notNull(),
  organizer: text('organizer').notNull(),
  description: text('description').notNull(),
  supervisorId: text('supervisor_id').notNull(),
  supervisorName: text('supervisor_name').notNull(),
  mainAward: text('main_award').notNull(),
  hasOverallAward: integer('has_overall_award').notNull().default(1),
  imageUrl: text('image_url'),
  certificateNumber: text('certificate_number'),
  mediaPhotos: text('media_photos'),
  mediaVideos: text('media_videos'),
  createdAt: text('created_at').notNull(),
});

export const competitionParticipants = sqliteTable('competition_participants', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id')
    .notNull()
    .references(() => competitions.id, { onDelete: 'cascade' }),
  studentId: text('student_id').notNull(),
  studentName: text('student_name').notNull(),
  award: text('award').notNull(),
  score: real('score'),
  placeDescription: text('place_description'),
  roleInTeam: text('role_in_team'),
});

export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at'),
});

export const staticFiles = sqliteTable('static_files', {
  id: text('id').primaryKey(),
  originalName: text('original_name').notNull(),
  filename: text('filename').notNull(),
  filePath: text('file_path').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  category: text('category').notNull().default('general'),
  entityId: text('entity_id'),
  createdAt: text('created_at').notNull(),
});

export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull(),
  targetRole: text('target_role').notNull(),
  competitionId: text('competition_id'),
  competitionTitle: text('competition_title'),
  imageUrl: text('image_url'),
  createdAt: text('created_at').notNull(),
  isRead: integer('is_read').notNull().default(0),
  priority: text('priority').notNull().default('normal'),
});

export const exemplaryContests = sqliteTable('exemplary_contests', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  scope: text('scope').notNull(), // 'talyp' | 'topar'
  academicYear: text('academic_year').notNull(),
  date: text('date').notNull(),
  location: text('location').notNull(),
  description: text('description').notNull(),
  isActive: integer('is_active').notNull().default(1),
  createdAt: text('created_at').notNull(),
});

export const exemplaryConditions = sqliteTable('exemplary_conditions', {
  id: text('id').primaryKey(),
  contestId: text('contest_id')
    .notNull()
    .references(() => exemplaryContests.id, { onDelete: 'cascade' }),
  orderIndex: integer('order_index').notNull().default(0),
  title: text('title').notNull(),
  description: text('description'),
  maxPoints: integer('max_points').notNull().default(100),
});

export const exemplaryEntries = sqliteTable('exemplary_entries', {
  id: text('id').primaryKey(),
  contestId: text('contest_id')
    .notNull()
    .references(() => exemplaryContests.id, { onDelete: 'cascade' }),
  entryType: text('entry_type').notNull(), // 'talyp' | 'topar'
  personId: text('person_id'),
  name: text('name').notNull(),
  faculty: text('faculty').notNull(),
  courseOrYear: text('course_or_year'),
  supervisorName: text('supervisor_name'),
  memberSummary: text('member_summary'),
  photoUrl: text('photo_url'),
  conditionScores: text('condition_scores').notNull().default('{}'),
  totalPoints: real('total_points').notNull().default(0),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

export const studentWorks = sqliteTable('student_works', {
  id: text('id').primaryKey(),
  workType: text('work_type').notNull(), // 'diplom' | 'yyllyk'
  studentId: text('student_id'),
  studentName: text('student_name').notNull(),
  studentGroup: text('student_group'),
  faculty: text('faculty'),
  supervisorId: text('supervisor_id'),
  supervisorName: text('supervisor_name').notNull(),
  academicYear: text('academic_year').notNull(),
  topic: text('topic').notNull(),
  subject: text('subject').notNull(),
  grade: text('grade').notNull(),
  fileUrl: text('file_url'),
  fileName: text('file_name'),
  summary: text('summary').notNull(),
  createdAt: text('created_at').notNull(),
});

// Drizzle Relations
export const competitionsRelations = relations(competitions, ({ many }) => ({
  participants: many(competitionParticipants),
}));

export const competitionParticipantsRelations = relations(
  competitionParticipants,
  ({ one }) => ({
    competition: one(competitions, {
      fields: [competitionParticipants.competitionId],
      references: [competitions.id],
    }),
  })
);

export const exemplaryContestsRelations = relations(exemplaryContests, ({ many }) => ({
  conditions: many(exemplaryConditions),
  entries: many(exemplaryEntries),
}));

export const exemplaryConditionsRelations = relations(exemplaryConditions, ({ one }) => ({
  contest: one(exemplaryContests, {
    fields: [exemplaryConditions.contestId],
    references: [exemplaryContests.id],
  }),
}));

export const exemplaryEntriesRelations = relations(exemplaryEntries, ({ one }) => ({
  contest: one(exemplaryContests, {
    fields: [exemplaryEntries.contestId],
    references: [exemplaryContests.id],
  }),
}));

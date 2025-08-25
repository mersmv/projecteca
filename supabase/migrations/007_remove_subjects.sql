-- Migration to remove subjects functionality
-- This removes the subjects table and subject_id column from projects

-- Drop the foreign key constraint and column from projects table
ALTER TABLE projects DROP COLUMN IF EXISTS subject_id;

-- Drop the subjects table
DROP TABLE IF EXISTS subjects;

-- Remove any RLS policies related to subjects (if any exist)
-- No additional policies to remove as subjects table is being dropped

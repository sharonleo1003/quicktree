import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://pjblaqyvvaywuwmwjxrf.supabase.co';
const SUPABASE_PUBLIC_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqYmxhcXl2dmF5d3V3bXdqeHJmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MzM4ODcsImV4cCI6MjA5MDEwOTg4N30.KsxJmh5aIFOobMfuDSCWzj5QXZ9IOfLVqW5B-G5cQ9g';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);

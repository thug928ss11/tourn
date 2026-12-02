CREATE TABLE `profile_views` (
	`profile` text NOT NULL,
	`session` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`profile`, `session`)
);

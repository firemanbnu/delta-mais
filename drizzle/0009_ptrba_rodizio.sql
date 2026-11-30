CREATE TABLE "ptrba_rodizio" (
	"numero" integer PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"instrutor" text,
	"fixo" boolean DEFAULT false NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ptrba_rodizio_base" (
	"id" integer PRIMARY KEY NOT NULL,
	"mes" date NOT NULL
);

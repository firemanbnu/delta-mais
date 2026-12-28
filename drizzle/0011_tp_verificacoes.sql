CREATE TABLE "tp_verificacoes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tp_verificacoes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"data" date NOT NULL,
	"horario" text NOT NULL,
	"local" text NOT NULL,
	"responsavel" text NOT NULL,
	"cargo" text NOT NULL,
	"equipe" text NOT NULL,
	"integrantes" jsonb NOT NULL,
	"itens" jsonb NOT NULL,
	"assinar" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "tp_verificacoes_data_idx" ON "tp_verificacoes" USING btree ("data");

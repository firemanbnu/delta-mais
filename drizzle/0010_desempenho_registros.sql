CREATE TABLE "desempenho_registros" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "desempenho_registros_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"efetivo_id" integer NOT NULL,
	"ciclo" integer NOT NULL,
	"data" date NOT NULL,
	"tipo" text NOT NULL,
	"competencia" integer,
	"texto" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "desempenho_registros" ADD CONSTRAINT "desempenho_registros_efetivo_id_efetivo_id_fk" FOREIGN KEY ("efetivo_id") REFERENCES "public"."efetivo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "desempenho_registros_efetivo_ciclo_idx" ON "desempenho_registros" USING btree ("efetivo_id","ciclo");
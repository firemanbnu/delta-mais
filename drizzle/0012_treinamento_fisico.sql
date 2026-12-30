CREATE TABLE "taf_perfil" (
	"efetivo_id" integer PRIMARY KEY NOT NULL,
	"sexo" text,
	"nascimento" date,
	"adaptado" boolean DEFAULT false NOT NULL,
	"observacao" text,
	"incluido" boolean DEFAULT false NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taf_programa" (
	"id" integer PRIMARY KEY NOT NULL,
	"inicio" date NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "taf_registros" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "taf_registros_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sessao_id" integer NOT NULL,
	"efetivo_id" integer NOT NULL,
	"presente" boolean DEFAULT true NOT NULL,
	"flexoes" integer,
	"abdominais" integer,
	"corrida" integer,
	"aerobio_min" integer,
	"adaptado" boolean DEFAULT false NOT NULL,
	"observacao" text
);
--> statement-breakpoint
CREATE TABLE "taf_sessoes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "taf_sessoes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"data" date NOT NULL,
	"tipo" text NOT NULL,
	"aplicador" text,
	"observacoes" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "taf_perfil" ADD CONSTRAINT "taf_perfil_efetivo_id_efetivo_id_fk" FOREIGN KEY ("efetivo_id") REFERENCES "public"."efetivo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "taf_registros" ADD CONSTRAINT "taf_registros_sessao_id_taf_sessoes_id_fk" FOREIGN KEY ("sessao_id") REFERENCES "public"."taf_sessoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "taf_registros" ADD CONSTRAINT "taf_registros_efetivo_id_efetivo_id_fk" FOREIGN KEY ("efetivo_id") REFERENCES "public"."efetivo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "taf_registros_sessao_efetivo_idx" ON "taf_registros" USING btree ("sessao_id","efetivo_id");--> statement-breakpoint
CREATE INDEX "taf_registros_efetivo_idx" ON "taf_registros" USING btree ("efetivo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "taf_sessoes_data_tipo_idx" ON "taf_sessoes" USING btree ("data","tipo");
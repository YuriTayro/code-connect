-- Postgres keeps "aplicação" and "aplicações" (or "botão" and "botões") apart
-- once accents are gone: plurals in -ões, -ães and -ãos are folded to -ão.
CREATE FUNCTION search_normalize(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  RETURN regexp_replace(lower($1), '(õe|ãe|ão|oe|ae|ao)s\M', 'ão', 'g');--> statement-breakpoint
-- "Node.js" and "React/Vue" are one token to the parser: index their parts too.
CREATE FUNCTION search_document(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  RETURN search_normalize($1) || ' ' || translate(search_normalize($1), './', '  ');--> statement-breakpoint
ALTER TABLE "posts" drop column "search_vector";--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "search_vector" "tsvector" GENERATED ALWAYS AS (setweight(to_tsvector('pt_unaccent'::regconfig, search_document(title)), 'A') ||
        setweight(to_tsvector('pt_unaccent'::regconfig, search_document(immutable_tags_text(tags))), 'B') ||
        setweight(to_tsvector('pt_unaccent'::regconfig, search_document(description)), 'C')) STORED;--> statement-breakpoint
-- Dropping the column dropped its index.
CREATE INDEX "posts_search_idx" ON "posts" USING gin ("search_vector");

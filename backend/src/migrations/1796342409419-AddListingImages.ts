import { MigrationInterface, QueryRunner } from "typeorm";

export class AddListingImages1796342409419 implements MigrationInterface {
	name = "AddListingImages1796342409419";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "listing_images" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "listing_id" uuid NOT NULL, "position" integer NOT NULL, "url" character varying(500) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_2abb5c9d795f27dbc4b10ced9dc" PRIMARY KEY ("id"))`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_listing_images_listing_id" ON "listing_images"  ("listing_id") `,
		);
		await queryRunner.query(
			`ALTER TABLE "listing_images" ADD CONSTRAINT "FK_listing_images_listing_id" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		// The image URL of each listing becomes its first image
		await queryRunner.query(
			`INSERT INTO "listing_images" ("listing_id", "position", "url") SELECT "id", 0, "image" FROM "listings" WHERE "image" IS NOT NULL AND "image" <> ''`,
		);
		await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "image"`);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "listings" ADD "image" character varying(500)`);
		// Only the first image fits back into the column
		await queryRunner.query(
			`UPDATE "listings" SET "image" = (SELECT "url" FROM "listing_images" WHERE "listing_id" = "listings"."id" ORDER BY "position" LIMIT 1)`,
		);
		await queryRunner.query(
			`ALTER TABLE "listing_images" DROP CONSTRAINT "FK_listing_images_listing_id"`,
		);
		await queryRunner.query(`DROP INDEX "public"."IDX_listing_images_listing_id"`);
		await queryRunner.query(`DROP TABLE "listing_images"`);
	}
}

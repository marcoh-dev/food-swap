import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSavedListings1797293128315 implements MigrationInterface {
	name = "AddSavedListings1797293128315";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`CREATE TABLE "saved_listings" ("user_id" uuid NOT NULL, "listing_id" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_saved_listings" PRIMARY KEY ("user_id", "listing_id"))`,
		);
		await queryRunner.query(
			`CREATE INDEX "IDX_saved_listings_listing_id" ON "saved_listings"  ("listing_id") `,
		);
		await queryRunner.query(
			`ALTER TABLE "saved_listings" ADD CONSTRAINT "FK_saved_listings_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
		await queryRunner.query(
			`ALTER TABLE "saved_listings" ADD CONSTRAINT "FK_saved_listings_listing_id" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "saved_listings" DROP CONSTRAINT "FK_saved_listings_listing_id"`,
		);
		await queryRunner.query(
			`ALTER TABLE "saved_listings" DROP CONSTRAINT "FK_saved_listings_user_id"`,
		);
		await queryRunner.query(`DROP INDEX "public"."IDX_saved_listings_listing_id"`);
		await queryRunner.query(`DROP TABLE "saved_listings"`);
	}
}

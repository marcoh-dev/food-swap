import { MigrationInterface, QueryRunner } from "typeorm";

export class AddListingImageData1796344422215 implements MigrationInterface {
	name = "AddListingImageData1796344422215";

	public async up(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(`ALTER TABLE "listing_images" ADD "data" bytea`);
		await queryRunner.query(
			`ALTER TABLE "listing_images" ADD "contentType" character varying(20)`,
		);
		await queryRunner.query(`ALTER TABLE "listing_images" ALTER COLUMN "url" DROP NOT NULL`);
		await queryRunner.query(
			`ALTER TABLE "listing_images" ADD CONSTRAINT "CHK_listing_images_url_or_data" CHECK (("url" IS NOT NULL AND "data" IS NULL AND "contentType" IS NULL) OR ("url" IS NULL AND "data" IS NOT NULL AND "contentType" IS NOT NULL))`,
		);
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		await queryRunner.query(
			`ALTER TABLE "listing_images" DROP CONSTRAINT "CHK_listing_images_url_or_data"`,
		);
		// Uploaded photos have no URL, so they can't stay without their data
		await queryRunner.query(`DELETE FROM "listing_images" WHERE "url" IS NULL`);
		await queryRunner.query(`ALTER TABLE "listing_images" ALTER COLUMN "url" SET NOT NULL`);
		await queryRunner.query(`ALTER TABLE "listing_images" DROP COLUMN "contentType"`);
		await queryRunner.query(`ALTER TABLE "listing_images" DROP COLUMN "data"`);
	}
}

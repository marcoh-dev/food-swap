// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PhotoField from "@/components/listing/PhotoField";
import { compressPhoto, type FormPhoto } from "@/lib/photos";

// jsdom has no canvas, so the compression is replaced by a fixed small JPEG
vi.mock("@/lib/photos", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/photos")>()),
	compressPhoto: vi.fn(),
}));

function jpeg(name: string) {
	return new File(["photo"], name, { type: "image/jpeg" });
}

const saved: FormPhoto[] = [
	{ key: "image-a", url: "https://example.com/a.jpg", imageId: "image-a" },
	{ key: "image-b", url: "https://example.com/b.jpg", imageId: "image-b" },
];

/** The field with its photos kept in state, like in the form. */
function Field({ submitCount = 0 }: { submitCount?: number }) {
	const [photos, setPhotos] = useState<FormPhoto[]>([]);
	return <PhotoField photos={photos} onChange={setPhotos} submitCount={submitCount} />;
}

/** Chooses files in the hidden file input, like the browser's file chooser. */
async function choose(...files: File[]) {
	// Off, so files the input doesn't accept still arrive, like with "All files" in the chooser
	const user = userEvent.setup({ applyAccept: false });
	const input = document.querySelector<HTMLInputElement>('input[type="file"]');
	if (!input) throw new Error("No file input");
	await user.upload(input, files);
}

beforeEach(() => {
	vi.mocked(compressPhoto).mockResolvedValue(new Blob(["small"], { type: "image/jpeg" }));
});

describe("PhotoField", () => {
	it("shows the photos, then one add slot, and marks the first photo as the cover", () => {
		render(<PhotoField photos={[saved[0]!]} onChange={vi.fn()} submitCount={0} />);

		expect(screen.getByRole("img", { name: "Foto 1 von 1, Titelbild" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Foto 1 entfernen" })).toBeInTheDocument();
		expect(screen.getAllByRole("button", { name: "Foto hinzufügen" })).toHaveLength(1);
	});

	it("lets photos be dragged once there are two, with German instructions", () => {
		const { rerender } = render(
			<PhotoField photos={[saved[0]!]} onChange={vi.fn()} submitCount={0} />,
		);
		expect(screen.queryByText("Ziehe ein Foto, um es zu verschieben.")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /^Foto 1 von 1/ })).not.toBeInTheDocument();

		rerender(<PhotoField photos={saved} onChange={vi.fn()} submitCount={0} />);

		expect(screen.getByText("Ziehe ein Foto, um es zu verschieben.")).toBeInTheDocument();
		const photo = screen.getByRole("button", { name: "Foto 1 von 2, Titelbild" });
		expect(photo).toHaveAttribute("aria-roledescription", "verschiebbares Foto");
		expect(photo).toHaveAccessibleDescription(
			"Drücke die Leertaste, um das Foto aufzunehmen. Verschiebe es mit den Pfeiltasten und lege es mit der Leertaste ab. Escape bricht das Verschieben ab.",
		);
	});

	it("shows the keyboard keys while a photo is moved with the keyboard", async () => {
		render(<PhotoField photos={saved} onChange={vi.fn()} submitCount={0} />);
		screen.getByRole("button", { name: "Foto 1 von 2, Titelbild" }).focus();

		await userEvent.keyboard(" ");

		expect(
			screen.getByText(
				"Mit den Pfeiltasten verschieben, Leertaste legt ab, Escape bricht ab.",
			),
		).toBeInTheDocument();

		await userEvent.keyboard("{Escape}");

		expect(screen.getByText("Ziehe ein Foto, um es zu verschieben.")).toBeInTheDocument();
	});

	it("adds the chosen photos compressed", async () => {
		render(<Field />);

		await choose(jpeg("a.jpg"), jpeg("b.jpg"));

		expect(compressPhoto).toHaveBeenCalledTimes(2);
		expect(
			await screen.findByRole("img", { name: "Foto 1 von 2, Titelbild" }),
		).toBeInTheDocument();
		expect(screen.getByRole("img", { name: "Foto 2 von 2" })).toBeInTheDocument();
	});

	it("keeps the first 3 photos when more are chosen", async () => {
		render(<Field />);

		await choose(jpeg("a.jpg"), jpeg("b.jpg"), jpeg("c.jpg"), jpeg("d.jpg"));

		expect(
			await screen.findByText("Du kannst maximal 3 Fotos hinzufügen."),
		).toBeInTheDocument();
		expect(screen.getByRole("img", { name: "Foto 3 von 3" })).toBeInTheDocument();
		// Full, so there's no slot left to add to
		expect(screen.queryByRole("button", { name: "Foto hinzufügen" })).not.toBeInTheDocument();
	});

	it("leaves out files that aren't JPEG, PNG or WebP", async () => {
		render(<Field />);

		await choose(new File(["gif"], "a.gif", { type: "image/gif" }));

		expect(
			await screen.findByText("Nur JPEG-, PNG- oder WebP-Bilder sind erlaubt."),
		).toBeInTheDocument();
		expect(screen.queryByRole("img")).not.toBeInTheDocument();
	});

	it("adds the same file twice as two photos", async () => {
		render(<Field />);

		await choose(jpeg("a.jpg"));
		await choose(jpeg("a.jpg"));

		expect(await screen.findByRole("img", { name: "Foto 2 von 2" })).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Foto 1 entfernen" }));
		expect(screen.getByRole("img", { name: "Foto 1 von 1, Titelbild" })).toBeInTheDocument();
	});

	it("removes the photo whose button was pressed", async () => {
		const onChange = vi.fn();
		render(<PhotoField photos={saved} onChange={onChange} submitCount={0} />);

		await userEvent.click(screen.getByRole("button", { name: "Foto 1 entfernen" }));

		expect(onChange).toHaveBeenCalledWith([saved[1]]);
	});

	it("clears the error when a photo is removed", async () => {
		render(<Field />);
		await choose(jpeg("a.jpg"), jpeg("b.jpg"), jpeg("c.jpg"), jpeg("d.jpg"));
		await screen.findByText("Du kannst maximal 3 Fotos hinzufügen.");

		await userEvent.click(screen.getByRole("button", { name: "Foto 1 entfernen" }));

		expect(screen.queryByText("Du kannst maximal 3 Fotos hinzufügen.")).not.toBeInTheDocument();
	});

	it("clears the error when the form is submitted", async () => {
		const { rerender } = render(<Field />);
		await choose(new File(["gif"], "a.gif", { type: "image/gif" }));
		await screen.findByText("Nur JPEG-, PNG- oder WebP-Bilder sind erlaubt.");

		rerender(<Field submitCount={1} />);

		expect(
			screen.queryByText("Nur JPEG-, PNG- oder WebP-Bilder sind erlaubt."),
		).not.toBeInTheDocument();
	});
});

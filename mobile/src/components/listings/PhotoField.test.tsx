import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";
import {
	launchCameraAsync,
	launchImageLibraryAsync,
	PermissionStatus,
	requestCameraPermissionsAsync,
} from "expo-image-picker";
import { useState } from "react";
import { Alert, type AlertButton, Linking } from "react-native";

import { PhotoField } from "@/components/listings/PhotoField";
import { compressPhoto, deletePhoto, discardPhoto, type FormPhoto } from "@/lib/photos";

jest.mock("expo-image-picker", () => ({
	...jest.requireActual<object>("expo-image-picker"),
	launchCameraAsync: jest.fn(),
	launchImageLibraryAsync: jest.fn(),
	requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock("@/lib/photos", () => ({
	compressPhoto: jest.fn(),
	deletePhoto: jest.fn(),
	discardPhoto: jest.fn(),
}));

/** The picker returns these photos. */
function pickerReturns(...uris: string[]) {
	jest.mocked(launchImageLibraryAsync).mockResolvedValue({
		canceled: false,
		assets: uris.map((uri) => ({ uri, width: 4000, height: 3000 })),
	});
}

/** The camera returns this photo, with access granted or not. */
function cameraReturns(uri: string, granted = true) {
	jest.mocked(requestCameraPermissionsAsync).mockResolvedValue({
		granted,
		status: granted ? PermissionStatus.GRANTED : PermissionStatus.DENIED,
		canAskAgain: false,
		expires: "never",
	});
	jest.mocked(launchCameraAsync).mockResolvedValue({
		canceled: false,
		assets: [{ uri, width: 4000, height: 3000 }],
	});
}

/** The field with its photos kept in state, like in the form. */
function Field() {
	const [photos, setPhotos] = useState<FormPhoto[]>([]);
	return <PhotoField photos={photos} onChange={setPhotos} />;
}

beforeEach(() => {
	jest.clearAllMocks();
	jest.spyOn(Alert, "alert").mockImplementation(() => {});
	jest.mocked(compressPhoto).mockImplementation((uri) =>
		Promise.resolve({ uri: `${uri}-small`, width: 1200, height: 900 }),
	);
});

describe("PhotoField", () => {
	it("adds the chosen photos compressed, each with a remove button", async () => {
		pickerReturns("a", "b");
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Aus Galerie" }));

		expect(launchImageLibraryAsync).toHaveBeenCalledWith(
			expect.objectContaining({ allowsMultipleSelection: true, selectionLimit: 3 }),
		);
		expect(compressPhoto).toHaveBeenCalledWith("a");
		expect(compressPhoto).toHaveBeenCalledWith("b");
		expect(screen.getByRole("button", { name: "Foto 1 entfernen" })).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Foto 2 entfernen" })).toBeOnTheScreen();
		// The picker's copies of the originals are deleted once compressed
		expect(jest.mocked(deletePhoto).mock.calls).toEqual([["a"], ["b"]]);
	});

	it("keeps the first 3 photos when the picker returns more", async () => {
		// Older Android versions ignore the selection limit
		pickerReturns("a", "b", "c", "d");
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Aus Galerie" }));

		expect(screen.getByText("Du kannst maximal 3 Fotos hinzufügen.")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Foto 3 entfernen" })).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: "Foto 4 entfernen" })).not.toBeOnTheScreen();
		// Full, so there's nothing more to choose
		expect(screen.queryByRole("button", { name: "Aus Galerie" })).not.toBeOnTheScreen();
	});

	it("only lets the picker choose the photos still allowed", async () => {
		pickerReturns("a");
		await render(<Field />);
		await userEvent.press(screen.getByRole("button", { name: "Aus Galerie" }));
		pickerReturns("b");

		await userEvent.press(screen.getByRole("button", { name: "Aus Galerie" }));

		expect(launchImageLibraryAsync).toHaveBeenLastCalledWith(
			expect.objectContaining({ selectionLimit: 2 }),
		);
	});

	it("removes the photo whose button was pressed", async () => {
		const onChange = jest.fn();
		await render(<PhotoField photos={[{ uri: "a" }, { uri: "b" }]} onChange={onChange} />);

		await userEvent.press(screen.getByRole("button", { name: "Foto 1 entfernen" }));

		expect(onChange).toHaveBeenCalledWith([{ uri: "b" }]);
		expect(discardPhoto).toHaveBeenCalledWith({ uri: "a" });
	});

	it("adds nothing when the picker is closed", async () => {
		jest.mocked(launchImageLibraryAsync).mockResolvedValue({ canceled: true, assets: null });
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Aus Galerie" }));

		expect(compressPhoto).not.toHaveBeenCalled();
		expect(screen.queryByRole("button", { name: "Foto 1 entfernen" })).not.toBeOnTheScreen();
	});

	it("adds a photo taken with the camera, compressed", async () => {
		cameraReturns("a");
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Foto aufnehmen" }));

		expect(compressPhoto).toHaveBeenCalledWith("a");
		expect(screen.getByRole("button", { name: "Foto 1 entfernen" })).toBeOnTheScreen();
		// The camera's original is deleted once compressed
		expect(deletePhoto).toHaveBeenCalledWith("a");
	});

	it("adds nothing when the camera is closed without a photo", async () => {
		cameraReturns("a");
		jest.mocked(launchCameraAsync).mockResolvedValue({ canceled: true, assets: null });
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Foto aufnehmen" }));

		expect(compressPhoto).not.toHaveBeenCalled();
		expect(screen.queryByRole("button", { name: "Foto 1 entfernen" })).not.toBeOnTheScreen();
	});

	it("explains how to allow the camera when access is denied", async () => {
		cameraReturns("a", false);
		const openSettings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Foto aufnehmen" }));

		expect(launchCameraAsync).not.toHaveBeenCalled();
		expect(Alert.alert).toHaveBeenCalledWith(
			"Kein Zugriff auf die Kamera",
			expect.any(String),
			expect.any(Array),
		);
		const buttons = jest.mocked(Alert.alert).mock.calls[0]?.[2] as AlertButton[];
		buttons.find((button) => button.text === "Einstellungen öffnen")?.onPress?.();
		expect(openSettings).toHaveBeenCalled();
	});
});

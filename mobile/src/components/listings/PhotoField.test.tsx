import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import {
	launchCameraAsync,
	launchImageLibraryAsync,
	PermissionStatus,
	requestCameraPermissionsAsync,
} from "expo-image-picker";
import { type ReactNode, useState } from "react";
import { AccessibilityInfo, ActionSheetIOS, Alert, type AlertButton, Linking } from "react-native";

import { PhotoField } from "@/components/listings/PhotoField";
import {
	compressPhoto,
	deletePhoto,
	discardPhoto,
	type FormPhoto,
	type PhotoSource,
} from "@/lib/photos";

jest.mock("expo-image-picker", () => ({
	...jest.requireActual<object>("expo-image-picker"),
	launchCameraAsync: jest.fn(),
	launchImageLibraryAsync: jest.fn(),
	requestCameraPermissionsAsync: jest.fn(),
}));
// Reanimated doesn't run in Jest; a plain list renders the photos the same way, without dragging
// The grid's props, so a test can report an order change like dragging does
let gridProps: { onOrderChange: (params: { indexToKey: string[] }) => void } | undefined;
jest.mock("react-native-sortables", () => {
	const { Fragment } = jest.requireActual<typeof import("react")>("react");
	return {
		__esModule: true,
		default: {
			Grid: <I,>(props: {
				data: I[];
				keyExtractor: (item: I) => string;
				renderItem: (info: { item: I; index: number }) => ReactNode;
				onOrderChange: (params: { indexToKey: string[] }) => void;
			}) => {
				gridProps = props;
				return props.data.map((item, index) => (
					<Fragment key={props.keyExtractor(item)}>
						{props.renderItem({ item, index })}
					</Fragment>
				));
			},
		},
	};
});
// The native menu doesn't open in Jest; a button per move stands in for its items
jest.mock("@/components/listings/PhotoMovesMenu", () => {
	const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
	const { PHOTO_MOVES, photoMovesFor } = jest.requireActual<
		typeof import("@food-swap/shared/photo-moves")
	>("@food-swap/shared/photo-moves");
	return {
		PhotoMovesMenu: ({
			index,
			count,
			onMove,
		}: {
			index: number;
			count: number;
			onMove: (move: string) => void;
		}) =>
			photoMovesFor(index, count).map((move) => (
				<Pressable
					key={move}
					accessibilityRole="button"
					accessibilityLabel={`Foto ${index + 1}: ${PHOTO_MOVES[move]}`}
					onPress={() => onMove(move)}
				>
					<Text>{PHOTO_MOVES[move]}</Text>
				</Pressable>
			)),
	};
});
jest.mock("@/lib/photos", () => ({
	...jest.requireActual<object>("@/lib/photos"),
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

/** Presses the add slot and chooses in the sheet; iOS is the test platform. */
async function addFrom(source: PhotoSource) {
	jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions").mockImplementation(
		(_options, callback) => callback(source === "library" ? 0 : 1),
	);
	await userEvent.press(screen.getByRole("button", { name: "Foto hinzufügen" }));
}

/** The field with its photos kept in state, like in the form. */
function Field({ submitCount = 0 }: { submitCount?: number }) {
	const [photos, setPhotos] = useState<FormPhoto[]>([]);
	return <PhotoField photos={photos} onChange={setPhotos} submitCount={submitCount} />;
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

		await addFrom("library");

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

		await addFrom("library");

		expect(screen.getByText("Du kannst maximal 3 Fotos hinzufügen.")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Foto 3 entfernen" })).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: "Foto 4 entfernen" })).not.toBeOnTheScreen();
		// Full, so there's no slot left to add to
		expect(screen.queryByRole("button", { name: "Foto hinzufügen" })).not.toBeOnTheScreen();
	});

	it("clears the error when a photo is removed", async () => {
		pickerReturns("a", "b", "c", "d");
		await render(<Field />);
		await addFrom("library");

		await userEvent.press(screen.getByRole("button", { name: "Foto 1 entfernen" }));

		expect(screen.queryByText("Du kannst maximal 3 Fotos hinzufügen.")).not.toBeOnTheScreen();
	});

	it("clears the error when the form is submitted", async () => {
		pickerReturns("a", "b", "c", "d");
		const { rerender } = await render(<Field />);
		await addFrom("library");

		await rerender(<Field submitCount={1} />);

		expect(screen.queryByText("Du kannst maximal 3 Fotos hinzufügen.")).not.toBeOnTheScreen();
	});

	it("only lets the picker choose the photos still allowed", async () => {
		pickerReturns("a");
		await render(<Field />);
		await addFrom("library");
		pickerReturns("b");

		await addFrom("library");

		expect(launchImageLibraryAsync).toHaveBeenLastCalledWith(
			expect.objectContaining({ selectionLimit: 2 }),
		);
	});

	it("removes the photo whose button was pressed", async () => {
		const onChange = jest.fn();
		await render(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }]}
				onChange={onChange}
			/>,
		);

		await userEvent.press(screen.getByRole("button", { name: "Foto 1 entfernen" }));

		expect(onChange).toHaveBeenCalledWith([{ uri: "b" }]);
		expect(discardPhoto).toHaveBeenCalledWith({ uri: "a" });
	});

	it("shows the photos, then one add slot, and marks the first photo as the cover", async () => {
		await render(<PhotoField submitCount={0} photos={[{ uri: "a" }]} onChange={jest.fn()} />);

		expect(screen.getAllByRole("button", { name: "Foto hinzufügen" })).toHaveLength(1);
		expect(screen.getAllByText("Titelbild")).toHaveLength(1);
	});

	it("moves the cover bar while dragging to the photo that would be first", async () => {
		await render(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }]}
				onChange={jest.fn()}
			/>,
		);

		await act(() => gridProps?.onOrderChange({ indexToKey: ["b", "a"] }));

		expect(
			within(screen.getByLabelText("Foto 2 von 2")).getByText("Titelbild"),
		).toBeOnTheScreen();
		expect(screen.getAllByText("Titelbild")).toHaveLength(1);
	});

	it("offers the gallery and the camera in the sheet, and adds nothing when cancelled", async () => {
		const showSheet = jest
			.spyOn(ActionSheetIOS, "showActionSheetWithOptions")
			.mockImplementation((_options, callback) => callback(2));
		await render(<Field />);

		await userEvent.press(screen.getByRole("button", { name: "Foto hinzufügen" }));

		expect(showSheet).toHaveBeenCalledWith(
			{ options: ["Aus Galerie", "Foto aufnehmen", "Abbrechen"], cancelButtonIndex: 2 },
			expect.any(Function),
		);
		expect(launchImageLibraryAsync).not.toHaveBeenCalled();
		expect(launchCameraAsync).not.toHaveBeenCalled();
	});

	it("explains how to move photos once there are two", async () => {
		const hint = /Halte ein Foto gedrückt, um es zu verschieben\./;
		const { rerender } = await render(
			<PhotoField submitCount={0} photos={[{ uri: "a" }]} onChange={jest.fn()} />,
		);
		expect(screen.queryByText(hint)).not.toBeOnTheScreen();

		await rerender(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }]}
				onChange={jest.fn()}
			/>,
		);

		expect(screen.getByText(hint)).toBeOnTheScreen();
	});

	it("labels each photo with its place, the first as the cover", async () => {
		await render(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }]}
				onChange={jest.fn()}
			/>,
		);

		expect(screen.getByLabelText("Foto 1 von 2, Titelbild")).toBeOnTheScreen();
		expect(screen.getByLabelText("Foto 2 von 2")).toBeOnTheScreen();
	});

	it("offers screen reader moves only where the photo can go", async () => {
		await render(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }, { uri: "c" }]}
				onChange={jest.fn()}
			/>,
		);

		const actionsOf = (label: string) =>
			screen
				.getByLabelText(label)
				.props.accessibilityActions.map((action: { label: string }) => action.label);
		expect(actionsOf("Foto 1 von 3, Titelbild")).toEqual(["Nach hinten verschieben"]);
		expect(actionsOf("Foto 2 von 3")).toEqual([
			"Nach vorne verschieben",
			"Nach hinten verschieben",
		]);
		expect(actionsOf("Foto 3 von 3")).toEqual(["Nach vorne verschieben"]);
	});

	it.each([
		["forward", "Foto 2 von 3", ["b", "a", "c"], "Foto 2 ist jetzt Foto 1"],
		["backward", "Foto 2 von 3", ["a", "c", "b"], "Foto 2 ist jetzt Foto 3"],
	])(
		"moves a photo %s for a screen reader and says where it went",
		async (actionName, label, order, message) => {
			const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
			const onChange = jest.fn();
			await render(
				<PhotoField
					submitCount={0}
					photos={[{ uri: "a" }, { uri: "b" }, { uri: "c" }]}
					onChange={onChange}
				/>,
			);

			fireEvent(screen.getByLabelText(label), "accessibilityAction", {
				nativeEvent: { actionName },
			});

			expect(onChange).toHaveBeenCalledWith(order.map((uri) => ({ uri })));
			expect(announce).toHaveBeenCalledWith(message);
		},
	);

	it("offers the menu's moves only where the photo can go", async () => {
		await render(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }, { uri: "c" }]}
				onChange={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("button", { name: "Foto 1: Nach hinten verschieben" }),
		).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: "Foto 1: Nach vorne verschieben" })).toBeNull();
		expect(
			screen.queryByRole("button", { name: "Foto 3: Nach hinten verschieben" }),
		).toBeNull();
	});

	it("moves a photo with the menu and says where it went", async () => {
		const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
		const onChange = jest.fn();
		await render(
			<PhotoField
				submitCount={0}
				photos={[{ uri: "a" }, { uri: "b" }, { uri: "c" }]}
				onChange={onChange}
			/>,
		);

		await userEvent.press(
			screen.getByRole("button", { name: "Foto 3: Nach vorne verschieben" }),
		);

		expect(onChange).toHaveBeenCalledWith([{ uri: "a" }, { uri: "c" }, { uri: "b" }]);
		expect(announce).toHaveBeenCalledWith("Foto 3 ist jetzt Foto 2");
	});

	it("has no menu with a single photo", async () => {
		await render(<PhotoField submitCount={0} photos={[{ uri: "a" }]} onChange={jest.fn()} />);

		expect(screen.queryByRole("button", { name: /verschieben/ })).toBeNull();
	});

	it("adds nothing when the picker is closed", async () => {
		jest.mocked(launchImageLibraryAsync).mockResolvedValue({ canceled: true, assets: null });
		await render(<Field />);

		await addFrom("library");

		expect(compressPhoto).not.toHaveBeenCalled();
		expect(screen.queryByRole("button", { name: "Foto 1 entfernen" })).not.toBeOnTheScreen();
	});

	it("adds a photo taken with the camera, compressed", async () => {
		cameraReturns("a");
		await render(<Field />);

		await addFrom("camera");

		expect(compressPhoto).toHaveBeenCalledWith("a");
		expect(screen.getByRole("button", { name: "Foto 1 entfernen" })).toBeOnTheScreen();
		// The camera's original is deleted once compressed
		expect(deletePhoto).toHaveBeenCalledWith("a");
	});

	it("adds nothing when the camera is closed without a photo", async () => {
		cameraReturns("a");
		jest.mocked(launchCameraAsync).mockResolvedValue({ canceled: true, assets: null });
		await render(<Field />);

		await addFrom("camera");

		expect(compressPhoto).not.toHaveBeenCalled();
		expect(screen.queryByRole("button", { name: "Foto 1 entfernen" })).not.toBeOnTheScreen();
	});

	it("explains how to allow the camera when access is denied", async () => {
		cameraReturns("a", false);
		const openSettings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
		await render(<Field />);

		await addFrom("camera");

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

import { Image, type ImageRef } from "expo-image";
import { useSyncExternalStore } from "react";
import { Dimensions, PixelRatio } from "react-native";
import { captureScreen, releaseCapture } from "react-native-view-shot";

// A recent screenshot of the current tab, shown on the Neu tab below the listing form. It has to
// exist before the tap: the tab bar switches to Neu right away, before JavaScript hears about it

const CAPTURE_DELAY_MS = 300;
// Dimmed and pushed back below the sheet, so 2x looks the same as 3x with less than half the memory
const MAX_SCALE = 2;

let enabled = false;
let snapshot: ImageRef | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
// Increased on every schedule and cancel, so a capture that finishes too late is dropped
let generation = 0;
const listeners = new Set<() => void>();

function setSnapshot(image: ImageRef | null) {
	snapshot = image;
	listeners.forEach((listener) => listener());
}

async function capture(captureGeneration: number) {
	const { width, height } = Dimensions.get("window");
	const scale = Math.min(PixelRatio.get(), MAX_SCALE);
	let uri: string | undefined;
	try {
		uri = await captureScreen({
			format: "jpg",
			quality: 0.8,
			width: Math.round(width * scale),
			height: Math.round(height * scale),
		});
		const image = await Image.loadAsync(uri);
		if (captureGeneration !== generation) {
			// Never shown, so it can go right away
			image.release();
			return;
		}
		setSnapshot(image);
	} catch {
		// The previous screenshot stays
	} finally {
		if (uri) releaseCapture(uri);
	}
}

/** Takes a new screenshot once the screen has settled; called again, it restarts the wait. */
export function scheduleTabSnapshot() {
	if (!enabled) return;
	clearTimeout(timer);
	const captureGeneration = ++generation;
	timer = setTimeout(() => void capture(captureGeneration), CAPTURE_DELAY_MS);
}

/** Stops a pending screenshot, e.g. when the tab is left before it was taken. */
export function cancelTabSnapshot() {
	clearTimeout(timer);
	generation++;
}

/** Only logged in, the Neu tab opens the form over the screenshot; logging out drops it. */
export function setTabSnapshotsEnabled(value: boolean) {
	enabled = value;
	if (!value) {
		cancelTabSnapshot();
		setSnapshot(null);
	}
}

// A screenshot while the list moves makes it stutter, so one is only taken once it stopped
let scrolling = false;

function startScrolling() {
	scrolling = true;
	cancelTabSnapshot();
}

function stopScrolling() {
	scrolling = false;
	scheduleTabSnapshot();
}

/** Props for a tab's list: a new screenshot after scrolling and after the content changed. */
export const tabSnapshotScrollProps = {
	onScrollBeginDrag: startScrolling,
	// Lifting the finger ends the drag; when the list keeps sliding, this cancels it again
	onScrollEndDrag: stopScrolling,
	onMomentumScrollBegin: startScrolling,
	onMomentumScrollEnd: stopScrolling,
	onContentSizeChange: () => {
		if (!scrolling) scheduleTabSnapshot();
	},
};

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function useTabSnapshot() {
	return useSyncExternalStore(subscribe, () => snapshot);
}

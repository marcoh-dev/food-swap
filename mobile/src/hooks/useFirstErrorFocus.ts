import { useRef } from "react";
import {
	AccessibilityInfo,
	type LayoutChangeEvent,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	type TextInputInstance,
} from "react-native";
import type { KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";

import { findFirstError } from "@/lib/formErrors";

/** Space above the field after scrolling, so its label isn't at the edge. */
const TOP_MARGIN = 24;

/**
 * Moves to the first field with an error after a failed submit: scrolls up to it when it's above
 * the visible area, focuses it when it's a text field and announces the error for screen readers.
 *
 * `labels` lists the form's fields in screen order. Spread `scrollProps` on the scroll view and
 * `fieldProps(name)` on a View around each field (a direct child of the scroll content); text
 * fields also get `inputRef(name)`. `topInset` is the area the content scrolls behind, e.g. the
 * status bar on a screen without a header.
 */
export function useFirstErrorFocus<T extends string>(labels: Record<T, string>, topInset = 0) {
	const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
	const scrollY = useRef(0);
	const fieldYs = useRef(new Map<T, number>());
	const inputs = useRef(new Map<T, TextInputInstance>());

	const scrollProps = {
		ref: scrollRef,
		scrollEventThrottle: 16,
		onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
			scrollY.current = event.nativeEvent.contentOffset.y;
		},
	};

	function fieldProps(name: T) {
		return {
			onLayout: (event: LayoutChangeEvent) => {
				fieldYs.current.set(name, event.nativeEvent.layout.y);
			},
		};
	}

	function inputRef(name: T) {
		return (input: TextInputInstance | null) => {
			if (input) {
				inputs.current.set(name, input);
			} else {
				inputs.current.delete(name);
			}
		};
	}

	function focusFirstError(getError: (name: T) => string | undefined) {
		const first = findFirstError(labels, getError);
		if (!first) {
			return;
		}

		// Only up: the first error is above the submit button the user just pressed, and
		// scrolling past the end of the content would leave a gap on iOS
		const y = (fieldYs.current.get(first.name) ?? 0) - topInset - TOP_MARGIN;
		if (y < scrollY.current) {
			scrollRef.current?.scrollTo({ y, animated: true });
		}
		inputs.current.get(first.name)?.focus();
		AccessibilityInfo.announceForAccessibility(`${first.label}: ${first.error}`);
	}

	/** Shows an error at the top of the form, e.g. when the server rejected the submit. */
	function scrollToTop() {
		scrollRef.current?.scrollTo({ y: 0, animated: true });
	}

	return { scrollProps, fieldProps, inputRef, focusFirstError, scrollToTop };
}

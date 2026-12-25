import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSignup } from "./signup";

beforeEach(async () => {
	await AsyncStorage.clear();
	useSignup.getState().reset();
});

describe("signup store", () => {
	it("starts empty", () => {
		expect(useSignup.getState()).toMatchObject({
			phoneInput: "",
			phone: null,
			token: null,
			firstName: null,
		});
	});
	it("keeps what the user typed so Back shows it again", () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		expect(useSignup.getState()).toMatchObject({
			phone: "+2348035550142",
			phoneInput: "803 555 0142",
		});
	});
	it("holds the verified token and the first name", () => {
		useSignup.getState().setVerified("tok");
		useSignup.getState().setFirstName("Satar");
		expect(useSignup.getState()).toMatchObject({
			token: "tok",
			firstName: "Satar",
		});
	});
	it("starts the progress over when the phone changes", () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		useSignup.getState().setVerified("tok");
		useSignup.getState().setFirstName("Satar");
		useSignup.getState().setPhone("+2349035550142", "903 555 0142");
		expect(useSignup.getState()).toMatchObject({
			token: null,
			firstName: null,
		});
	});
	it("keeps the progress when the same phone is sent again", () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		useSignup.getState().setVerified("tok");
		useSignup.getState().setPhone("+2348035550142", "0803 555 0142");
		expect(useSignup.getState().token).toBe("tok");
	});
	it("resets everything", () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		useSignup.getState().setVerified("tok");
		useSignup.getState().reset();
		expect(useSignup.getState()).toMatchObject({
			phoneInput: "",
			phone: null,
			token: null,
			firstName: null,
		});
	});
	it("holds only the four fields and no code, BVN or PIN", () => {
		const keys = Object.keys(useSignup.getState()).filter(
			(k) =>
				typeof (useSignup.getState() as Record<string, unknown>)[k] !==
				"function",
		);
		expect(keys.sort()).toEqual(["firstName", "phone", "phoneInput", "token"]);
	});
	it("is never written to storage", async () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		useSignup.getState().setVerified("tok-secret");
		expect(await AsyncStorage.getAllKeys()).toEqual([]);
	});
});

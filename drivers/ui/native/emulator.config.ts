export const ANDROID_EMULATOR = {
	executable: process.env.ADB_EXECUTABLE ?? '',
	home: process.env.ANDROID_HOME ?? '',
	root: process.env.ANDROID_SDK_ROOT ?? '',
} as const;

export const IOS_SIMULATOR = {} as const;

/**
 * firmware types supported by a device for FOTA
 */
export const FwType = {
	APP: 'APP',
	MODEM: 'MODEM',
	BOOT: 'BOOT',
	SOFTDEVICE: 'SOFTDEVICE',
	BOOTLOADER: 'BOOTLOADER',
	MDM_FULL: 'MDM_FULL',
} as const
export type FwType = (typeof FwType)[keyof typeof FwType]

import {defineConfig} from '@neon/config/v1'

export default defineConfig({
  functions: {
    booking: {
      name: 'ICON booking',
      source: './functions/booking.ts',
      env: {
        RESEND_API_KEY: process.env.RESEND_API_KEY,
        EMAIL_FROM: process.env.EMAIL_FROM,
      },
    },
  },
})

import {defineConfig} from '@neon/config/v1'

export default defineConfig({
  functions: {
    booking: {
      name: 'Barber booking',
      source: './functions/booking.ts',
      env: {
        BREVO_API_KEY: {value: process.env.BREVO_API_KEY, required: false},
        RESEND_API_KEY: {value: process.env.RESEND_API_KEY, required: false},
        EMAIL_FROM: {value: process.env.EMAIL_FROM, required: false},
        EMAIL_FROM_NAME: {value: process.env.EMAIL_FROM_NAME, required: false},
        EMAIL_FROM_ADDRESS: {value: process.env.EMAIL_FROM_ADDRESS, required: false},
      },
    },
  },
})

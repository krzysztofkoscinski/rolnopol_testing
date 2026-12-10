/**
 * Payment cards for account top-ups. Rolnopol checks the card number (Luhn checksum)
 * and the CVV format only, so the public Stripe test card numbers work.
 * See https://docs.stripe.com/testing#cards
 */
export interface PaymentCard {
  cardNumber: string;
  cvv: string;
}

export const testCards = {
  visa: { cardNumber: '4242424242424242', cvv: '123' },
  mastercard: { cardNumber: '5555555555554444', cvv: '123' },
  amex: { cardNumber: '378282246310005', cvv: '1234' },
  /** Visa number with the last digit changed, so the Luhn checksum fails. */
  invalidNumber: { cardNumber: '4242424242424241', cvv: '123' },
} as const satisfies Record<string, PaymentCard>;

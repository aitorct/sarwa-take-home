import { Redirect } from 'expo-router';

// An unknown link opens Stocks.
export default function NotFound() {
  return <Redirect href="/" />;
}

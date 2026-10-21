
import OrderSuccessPage from "../../../components/order-status";

type PageProps = {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{
    orderId?: string;
    accessToken?: string;
  }>;
};

export default async function OrderSuccessRoute({
  params,
  searchParams,
}: PageProps) {
  const [{ orderNumber }, query] = await Promise.all([
    params,
    searchParams,
  ]);

  return (
    <OrderSuccessPage
      orderNumber={orderNumber}
      initialOrderId={query.orderId}
      initialToken={query.accessToken}
    />
  );
}

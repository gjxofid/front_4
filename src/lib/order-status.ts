/** 서버 주문 상태 → 화면 문구 (payments 모듈의 ORDER_STATUS와 같은 값) */
export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "결제 대기",
  PAID: "결제 완료",
  FAILED: "결제 실패",
  CANCELED: "취소됨",
  EXPIRED: "만료됨",
};

export interface ServerOrder {
  orderNumber: string;
  status: string;
  amount: number;
  orderName: string;
  method: string | null;
  createdAt: string;
  paidAt: string | null;
  items: { slug: string; name: string; unitPrice: number; qty: number }[];
  shippingFee: number;
  shipping?: { name: string; phone: string; address: string; memo: string };
}

import { can } from "@/lib/api/queries";
import type { RfqDetail } from "@/lib/api/types";
import { CustomerPicker } from "./customer-picker";

/** The RFQ's link to a customer record, with controls for roles that may change it. */
export async function RfqCustomer({ rfq }: { rfq: RfqDetail }) {
  const [canLink, canAdd] = await Promise.all([can("editRfqs"), can("editCustomers")]);
  return <CustomerPicker rfq={rfq} canLink={canLink} canAdd={canLink && canAdd} />;
}

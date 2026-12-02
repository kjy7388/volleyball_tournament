import { Analytics } from "@vercel/analytics/react";
import { publicPageBeforeSend } from "../utils/analytics";

export default function PublicAnalytics() {
  return <Analytics beforeSend={publicPageBeforeSend} />;
}

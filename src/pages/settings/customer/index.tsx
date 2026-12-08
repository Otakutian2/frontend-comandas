import Layout from "@/components/Layout";
import dynamic from "next/dynamic";
import { ReactElement } from "react";
import { ProgressBar } from "@/components";

const DynamicCustomerPage = dynamic(
  () => import("@/sections/CustomerSection"),
  {
    loading: () => <ProgressBar />,
  }
);

const CustomerPage = () => {
  return <DynamicCustomerPage />;
};

CustomerPage.getLayout = (page: ReactElement) => {
  return <Layout>{page}</Layout>;
};

export default CustomerPage;
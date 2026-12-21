import { Tabs, TabsContent, TabsTrigger } from "@weiui/react";

export default function App() {
  return (
    <Tabs defaultValue="profile">
      <TabsTrigger value="profile">Profile</TabsTrigger>
      <TabsTrigger value="billing">Billing</TabsTrigger>
      <TabsContent value="profile">Profile details</TabsContent>
      <TabsContent value="billing">Billing details</TabsContent>
    </Tabs>
  );
}

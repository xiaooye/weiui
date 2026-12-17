import { Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/react";

export default function App() {
  return (
    <Tabs defaultValue="profile">
      <TabsList aria-label="Account">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="billing">Billing</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
      </TabsList>
      <TabsContent value="profile">Profile details</TabsContent>
      <TabsContent value="billing">Billing details</TabsContent>
      <TabsContent value="security">Security details</TabsContent>
    </Tabs>
  );
}

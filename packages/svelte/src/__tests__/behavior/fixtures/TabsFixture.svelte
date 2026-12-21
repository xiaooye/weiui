<script lang="ts">
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../index.ts";

let { orientation }: { orientation?: "horizontal" | "vertical" } = $props();
</script>

<Tabs defaultValue="profile" {orientation}>
  <TabsList aria-label="Account">
    <TabsTrigger value="profile">Profile</TabsTrigger>
    <TabsTrigger value="password">Password</TabsTrigger>
    <TabsTrigger value="billing" disabled>Billing</TabsTrigger>
    <TabsTrigger value="notifications">Notifications</TabsTrigger>
  </TabsList>
  <TabsContent value="profile">Profile panel</TabsContent>
  <TabsContent value="password">Password panel</TabsContent>
  <TabsContent value="billing">Billing panel</TabsContent>
  <TabsContent value="notifications">Notifications panel</TabsContent>
</Tabs>

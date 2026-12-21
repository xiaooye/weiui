<script lang="ts">
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@weiui/svelte";
</script>

<Tabs defaultValue="profile">
  <TabsList aria-label="Account">
    <TabsTrigger value="profile">Profile</TabsTrigger>
    <TabsTrigger value="billing">Billing</TabsTrigger>
  </TabsList>
  <TabsContent value="profile">Profile details</TabsContent>
  <TabsContent value="billing">Billing details</TabsContent>
</Tabs>

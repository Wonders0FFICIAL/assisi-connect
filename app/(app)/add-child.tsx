import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { KeyboardAvoidingView, Platform } from "react-native";
import { api } from "../../src/api";
import { useSession } from "../../src/store/session";
import { ChildForm } from "../../src/ui/ChildForm";
import { Card, Screen } from "../../src/ui/primitives";

export default function AddChild() {
  const qc = useQueryClient();
  const select = useSession((s) => s.selectStudent);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen title="Add a child" subtitle="Link another student to your account">
        <Card style={{ padding: 18 }}>
          <ChildForm onSubmit={async (c) => {
            const added = await api.addStudent(c);
            await qc.invalidateQueries();
            select(added.id);
            router.back();
          }} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

import { AppShell } from "@astryxdesign/core/AppShell";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function HomePage() {
  return (
    <AppShell>
      <VStack gap={6} padding={8} maxWidth={640}>
        <VStack gap={2}>
          <Heading level={1}>Taan</Heading>
          <Text color="secondary">Your music, your space.</Text>
        </VStack>

        <Card padding={6}>
          <VStack gap={4}>
            <Heading level={3}>Theme check</Heading>
            <Text color="secondary">
              Dark background (#121212), surface card (#181818), and Taan green
              accent (#1ED760) should all look crisp with comfortable padding.
            </Text>
            <HStack gap={3}>
              <Button label="Play music" variant="primary" />
              <Button label="Explore" variant="secondary" />
            </HStack>
          </VStack>
        </Card>
      </VStack>
    </AppShell>
  );
}
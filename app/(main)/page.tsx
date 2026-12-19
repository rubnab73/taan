import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function HomePage() {
    return (
        <VStack gap={6} maxWidth={960}>
            <VStack gap={2}>
                <Heading level={1}>Good evening</Heading>
                <Text color="secondary">Welcome to Taan — your music, your space.</Text>
            </VStack>

            <Card padding={6}>
                <VStack gap={4}>
                    <Heading level={3}>Shell ready</Heading>
                    <Text color="secondary">
                        Sidebar navigation stays pinned, this area scrolls independently,
                        and the global audio player will mount in the bottom bar next.
                    </Text>
                    <HStack gap={3}>
                        <Button label="Explore music" variant="primary" href="/explore" />
                        <Button label="Your library" variant="secondary" href="/library" />
                    </HStack>
                </VStack>
            </Card>
        </VStack>
    );
}
package probe;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.*;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.damagesource.DamageScaling;

public final class Probe implements ClientModInitializer {
    record Version(byte value) implements CustomPacketPayload {
        static final Type<Version> TYPE = new Type<>(Identifier.parse("modded_showcase:version"));
        public Type<Version> type() { return TYPE; }
    }
    public void onInitializeClient() {
        var codec = CustomPacketPayload.<FriendlyByteBuf, Version>codec(
            (value, buf) -> buf.writeByte(value.value()), buf -> new Version(buf.readByte()));
        PayloadTypeRegistry.clientboundConfiguration().register(Version.TYPE, codec);
        PayloadTypeRegistry.serverboundConfiguration().register(Version.TYPE, codec);
        ClientConfigurationNetworking.registerGlobalReceiver(Version.TYPE, (payload, ctx) -> {
            if (payload.value() != 1) throw new AssertionError("unexpected challenge");
            ((RegistryProbe)ctx.packetListener()).verifyDamage();
            int answer = Integer.getInteger("probe.version", 1);
            System.out.println("PROBE challenge=1 answer=" + answer);
            ClientConfigurationNetworking.send(new Version((byte)answer));
        });
        ClientPlayConnectionEvents.JOIN.register((listener, sender, client) -> {
            var key = ResourceKey.create(Registries.DAMAGE_TYPE, Identifier.parse("modded_showcase:resonance"));
            var damage = listener.registryAccess().lookupOrThrow(Registries.DAMAGE_TYPE).getOrThrow(key).value();
            if (!damage.msgId().equals("modded_showcase.resonance") ||
                damage.scaling() != DamageScaling.NEVER || damage.exhaustion() != 0.1f)
                throw new AssertionError(damage);
            System.out.println("PROBE Play damage=" + damage);
            client.stop();
        });
    }
}

package probe.mixin;
import probe.RegistryProbe;
import net.minecraft.client.multiplayer.ClientConfigurationPacketListenerImpl;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.DisconnectionDetails;
import net.minecraft.network.protocol.configuration.ClientboundRegistryDataPacket;
import net.minecraft.resources.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(ClientConfigurationPacketListenerImpl.class)
public abstract class ConfigurationMixin implements RegistryProbe {
    @Unique private volatile CompoundTag probeDamage;

    @Inject(method = "onDisconnect", at = @At("HEAD"))
    private void probeDisconnect(DisconnectionDetails details, CallbackInfo ci) {
        System.out.println("PROBE Configuration refusal=" + details.reason().getString());
    }
    @Inject(method = "handleRegistryData", at = @At("HEAD"))
    private void probeRegistry(ClientboundRegistryDataPacket packet, CallbackInfo ci) {
        if (!packet.registry().equals(Registries.DAMAGE_TYPE)) return;
        for (var entry : packet.entries()) {
            if (entry.id().equals(Identifier.parse("modded_showcase:resonance"))) {
                probeDamage = (CompoundTag)entry.data().orElseThrow();
            }
        }
    }
    public void verifyDamage() {
        var damage = probeDamage;
        if (damage == null || !damage.getString("message_id").orElseThrow().equals("modded_showcase.resonance")
            || !damage.getString("scaling").orElseThrow().equals("never") || damage.getFloat("exhaustion").orElseThrow() != 0.1f)
            throw new AssertionError("Missing or bad damage entry before challenge: " + damage);
        System.out.println("PROBE Configuration damage=" + damage);
    }
}

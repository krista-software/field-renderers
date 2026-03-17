package app.krista.extensions.clientrenderers;

import app.krista.extension.impl.anno.Domain;
import app.krista.extension.impl.anno.Extension;
import app.krista.extension.impl.anno.InvokerRequest;
import app.krista.extension.impl.anno.Java;

import java.util.Map;

@Java(version = Java.Version.JAVA_21)

@Domain(id = "catEntryDomain_c6bdbbb7-96c6-4354-a3bc-b5aa50f673a2",
        name = "Client Renderers",
        ecosystemId = "catEntryEcosystem_d3b05047-07b0-4b06-95a3-9fb8f7f608d9",
        ecosystemName = "Krista",
        ecosystemVersion = "0e6df6db-270b-4e19-88b4-d93ed122e3bb")

@Extension(
        version = "1.0.0-7",
        name = "Field Renderers",
        jaxrsId = "client-renderers",
        implementingDomainIds = "catEntryDomain_c6bdbbb7-96c6-4354-a3bc-b5aa50f673a2"
)
public final class ClientRenderersExtension {

    @InvokerRequest(InvokerRequest.Type.CUSTOM_TABS)
    public Map<String, String> getCustomTabs() {

        return Map.of("Component Showcase", "client-renderers/showcase");
    }

}

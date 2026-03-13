package app.krista.extensions.clientrenderers.api;

import app.krista.extensions.clientrenderers.service.RendererFileService;

import javax.inject.Inject;
import javax.ws.rs.GET;
import javax.ws.rs.Path;
import javax.ws.rs.Produces;
import javax.ws.rs.core.Response;

@Path("/")
public class ClientRenderersResource {

    private final RendererFileService rendererFileService;

    @Inject
    public ClientRenderersResource(RendererFileService rendererFileService) {
        this.rendererFileService = rendererFileService;
    }

    @GET
    @Path("/dynamic-field-renderer.js")
    @Produces("application/javascript")
    public Response getDynamicFieldRenderer() {
        return rendererFileService.getResponse();
    }

}

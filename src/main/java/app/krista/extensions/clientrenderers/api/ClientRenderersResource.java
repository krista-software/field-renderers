package app.krista.extensions.clientrenderers.api;

import app.krista.extensions.clientrenderers.service.RendererFileService;
import app.krista.extensions.clientrenderers.service.ShowcaseService;

import javax.inject.Inject;
import javax.ws.rs.GET;
import javax.ws.rs.Path;
import javax.ws.rs.Produces;
import javax.ws.rs.core.Response;

@Path("/")
public class ClientRenderersResource {

    private final RendererFileService rendererFileService;
    private final ShowcaseService showcaseService;

    @Inject
    public ClientRenderersResource(RendererFileService rendererFileService, ShowcaseService showcaseService) {

        this.rendererFileService = rendererFileService;
        this.showcaseService = showcaseService;
    }

    @GET
    @Path("/dynamic-field-renderer.js")
    @Produces("application/javascript")
    public Response getDynamicFieldRenderer() {

        return rendererFileService.getResponse();
    }

    @GET
    @Path("/showcase")
    @Produces("text/html")
    public Response getShowcase() {

        return showcaseService.getResponse();
    }

}

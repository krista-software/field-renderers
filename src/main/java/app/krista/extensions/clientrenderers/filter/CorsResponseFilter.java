package app.krista.extensions.clientrenderers.filter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.ws.rs.container.ContainerRequestContext;
import javax.ws.rs.container.ContainerResponseContext;
import javax.ws.rs.container.ContainerResponseFilter;
import javax.ws.rs.ext.Provider;
import java.io.IOException;

/**
 * CORS response filter that adds necessary headers to all API responses
 * to enable cross-origin requests from any origin (localhost and production).
 */
@Provider
public class CorsResponseFilter implements ContainerResponseFilter {

    private static final Logger LOGGER = LoggerFactory.getLogger(CorsResponseFilter.class);

    private static final String HEADER_ACCESS_CONTROL_ALLOW_ORIGIN = "Access-Control-Allow-Origin";
    private static final String HEADER_ACCESS_CONTROL_ALLOW_HEADERS = "Access-Control-Allow-Headers";
    private static final String HEADER_ACCESS_CONTROL_ALLOW_METHODS = "Access-Control-Allow-Methods";

    private static final String ALLOW_ORIGIN_VALUE = "*";
    private static final String ALLOW_HEADERS_FALLBACK = "Content-Type, Authorization, X-Krista-Original-URI, X-Krista-Application";
    private static final String ALLOW_METHODS_VALUE = "GET, POST, PUT, OPTIONS";

    @Override
    public void filter(ContainerRequestContext requestContext,
                       ContainerResponseContext responseContext) throws IOException {

        responseContext.getHeaders().add(HEADER_ACCESS_CONTROL_ALLOW_ORIGIN, ALLOW_ORIGIN_VALUE);
        responseContext.getHeaders().add(HEADER_ACCESS_CONTROL_ALLOW_METHODS, ALLOW_METHODS_VALUE);

        // Reflect back whatever headers the client requests — future-proofs against
        // any Krista-specific headers (x-krista-application, x-krista-*, etc.)
        String requestedHeaders = requestContext.getHeaderString("Access-Control-Request-Headers");
        String allowedHeaders = (requestedHeaders != null && !requestedHeaders.isBlank())
                ? requestedHeaders
                : ALLOW_HEADERS_FALLBACK;
        responseContext.getHeaders().add(HEADER_ACCESS_CONTROL_ALLOW_HEADERS, allowedHeaders);

        LOGGER.debug("CORS headers added for path: {}", requestContext.getUriInfo().getPath());
    }

}

import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { MessageCircle, ChevronRight, Plus, Trash2, Search, X, Archive, ArchiveRestore } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ConversationWithPersona, Persona, MessageSearchResult } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState, useEffect } from "react";

const personaFormSchema = z.object({
  id: z.string().min(1, "ID is required").regex(/^[a-z0-9-]+$/, "ID must contain only lowercase letters, numbers, and hyphens").max(20, "ID must be 20 characters or less"),
  name: z.string().min(1, "Name is required").max(50, "Name must be 50 characters or less"),
  avatar: z.string().url("Must be a valid URL"),
  description: z.string().min(1, "Description is required").max(100, "Description must be 100 characters or less"),
  systemPrompt: z.string().min(1, "System prompt is required").max(1000, "System prompt must be 1000 characters or less"),
});

type PersonaFormValues = z.infer<typeof personaFormSchema>;

export default function Home() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const { toast } = useToast();

  const { data: conversations, isLoading: conversationsLoading } = useQuery<ConversationWithPersona[]>({
    queryKey: ["/api/conversations", showArchived ? "archived" : "active"],
    queryFn: async () => {
      const url = showArchived ? "/api/conversations?archived=true" : "/api/conversations";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return res.json();
    },
  });

  const { data: personas, isLoading: personasLoading } = useQuery<Persona[]>({
    queryKey: ["/api/personas"],
  });

  const { data: searchResults, isLoading: searchLoading } = useQuery<MessageSearchResult[]>({
    queryKey: ["/api/search", searchQuery],
    queryFn: async () => {
      if (!searchQuery.trim()) return [];
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: searchOpen && searchQuery.trim().length > 0,
  });

  const form = useForm<PersonaFormValues>({
    resolver: zodResolver(personaFormSchema),
    defaultValues: {
      id: "",
      name: "",
      avatar: "",
      description: "",
      systemPrompt: "",
    },
  });

  const createPersonaMutation = useMutation({
    mutationFn: async (values: PersonaFormValues) => {
      return await apiRequest("POST", "/api/personas", values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/personas"] });
      setDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Persona created successfully!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create persona",
        variant: "destructive",
      });
    },
  });

  const deletePersonaMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/personas/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/personas"] });
      toast({
        title: "Success",
        description: "Persona deleted successfully!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete persona",
        variant: "destructive",
      });
    },
  });

  const deleteConversationMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      toast({
        title: "Success",
        description: "Conversation deleted successfully!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete conversation",
        variant: "destructive",
      });
    },
  });

  const archiveConversationMutation = useMutation({
    mutationFn: async ({ id, archived }: { id: string; archived: boolean }) => {
      return await apiRequest("PATCH", `/api/conversations/${id}/archive`, { archived });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      toast({
        title: "Success",
        description: variables.archived ? "Conversation archived!" : "Conversation restored!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to archive conversation",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: PersonaFormValues) => {
    createPersonaMutation.mutate(values);
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      deletePersonaMutation.mutate(id);
    }
  };

  const isLoading = conversationsLoading || personasLoading;

  const defaultPersonaIds = ["alex", "maya", "sam", "jordan"];

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="h-14 border-b flex items-center justify-between px-4 flex-shrink-0 gap-2">
        {searchOpen ? (
          <>
            <div className="flex-1 flex items-center gap-2">
              <Search className="w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-0 focus-visible:ring-0 px-0"
                autoFocus
                data-testid="input-search-messages"
              />
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery("");
              }}
              data-testid="button-close-search"
            >
              <X className="w-5 h-5" />
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold">
              {showArchived ? "Archived" : "Messages"}
            </h1>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setShowArchived(!showArchived)}
                data-testid="button-toggle-archived"
              >
                {showArchived ? (
                  <MessageCircle className="w-5 h-5" />
                ) : (
                  <Archive className="w-5 h-5" />
                )}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setSearchOpen(true)}
                data-testid="button-open-search"
              >
                <Search className="w-5 h-5" />
              </Button>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="icon" variant="ghost" data-testid="button-create-persona">
                    <Plus className="w-5 h-5" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Custom Persona</DialogTitle>
              <DialogDescription>
                Design your own AI persona with a unique personality and style.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Luna" {...field} data-testid="input-persona-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID (unique identifier)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., luna" {...field} data-testid="input-persona-id" />
                      </FormControl>
                      <FormDescription>
                        Lowercase letters, numbers, and hyphens only
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="avatar"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Avatar URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://api.dicebear.com/7.x/avataaars/svg?seed=Luna" 
                          {...field} 
                          data-testid="input-persona-avatar"
                        />
                      </FormControl>
                      <FormDescription>
                        Try DiceBear API for avatars
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Meditation Guide" {...field} data-testid="input-persona-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="systemPrompt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>System Prompt</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="You are Luna, a calm and wise meditation guide..." 
                          className="min-h-[100px]"
                          {...field} 
                          data-testid="input-persona-prompt"
                        />
                      </FormControl>
                      <FormDescription>
                        Define the personality and behavior of your AI
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button 
                    type="submit" 
                    disabled={createPersonaMutation.isPending}
                    data-testid="button-submit-persona"
                  >
                    {createPersonaMutation.isPending ? "Creating..." : "Create Persona"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
                </DialogContent>
              </Dialog>
            </div>
          </>
        )}
      </header>

      {/* AI Persona Quick Start Cards */}
      {personas && personas.length > 0 && (
        <div className="border-b px-4 py-3">
          <ScrollArea className="w-full">
            <div className="flex gap-3 pb-1">
              {personas.map((persona) => (
                <div key={persona.id} className="relative w-20 flex-shrink-0">
                  {!defaultPersonaIds.includes(persona.id) && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-background border border-border z-10"
                      onClick={(e) => {
                        e.preventDefault();
                        handleDelete(persona.id, persona.name);
                      }}
                      data-testid={`button-delete-persona-${persona.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                  <Link
                    href={`/chat/${persona.id}`}
                    data-testid={`persona-card-${persona.id}`}
                  >
                    <div className="flex flex-col items-center gap-2 hover-elevate active-elevate-2 rounded-md p-2 cursor-pointer">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={persona.avatar} alt={persona.name} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                          {persona.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium text-center line-clamp-2 leading-tight">
                        {persona.name}
                      </span>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Conversation List or Search Results */}
      <ScrollArea className="flex-1">
        {searchOpen && searchQuery.trim() ? (
          searchLoading ? (
            <div className="px-4 py-3 text-center text-sm text-muted-foreground">
              Searching...
            </div>
          ) : searchResults && searchResults.length > 0 ? (
            <div className="divide-y">
              {searchResults.map((result) => (
                <Link
                  key={result.id}
                  href={`/chat/${result.persona.id}`}
                  data-testid={`search-result-${result.id}`}
                >
                  <div className="px-4 py-3 flex gap-3 items-start hover-elevate active-elevate-2 cursor-pointer">
                    <Avatar className="w-12 h-12 flex-shrink-0">
                      <AvatarImage src={result.persona.avatar} alt={result.persona.name} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                        {result.persona.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <h3 className="text-base font-semibold truncate">
                          {result.persona.name}
                        </h3>
                        <time className="text-xs text-muted-foreground flex-shrink-0">
                          {formatDistanceToNow(new Date(result.createdAt), {
                            addSuffix: false,
                          })}
                        </time>
                      </div>
                      <p className="text-sm text-foreground line-clamp-2">
                        {result.content}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-1" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-4 px-4 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                <Search className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-semibold">No Results</h2>
                <p className="text-sm text-muted-foreground max-w-sm">
                  No messages found matching "{searchQuery}"
                </p>
              </div>
            </div>
          )
        ) : isLoading ? (
          <div className="divide-y">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="px-4 py-3 flex gap-3">
                <Skeleton className="w-12 h-12 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-full" />
                </div>
                <Skeleton className="h-3 w-12 mt-1" />
              </div>
            ))}
          </div>
        ) : conversations && conversations.length > 0 ? (
          <div className="divide-y">
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className="px-4 py-3 flex gap-3 items-start group"
                data-testid={`conversation-${conversation.id}`}
              >
                {/* Avatar */}
                <Link href={`/chat/${conversation.personaId}`}>
                  <Avatar className="w-12 h-12 flex-shrink-0 cursor-pointer">
                    <AvatarImage
                      src={conversation.persona.avatar}
                      alt={conversation.persona.name}
                    />
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                      {conversation.persona.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Link>

                {/* Content */}
                <Link 
                  href={`/chat/${conversation.personaId}`}
                  className="flex-1 min-w-0"
                >
                  <div className="cursor-pointer">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <h3 className="text-base font-semibold truncate">
                        {conversation.persona.name}
                      </h3>
                      <time className="text-xs text-muted-foreground flex-shrink-0">
                        {formatDistanceToNow(new Date(conversation.lastMessageAt), {
                          addSuffix: false,
                        })}
                      </time>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {conversation.lastMessagePreview || "No messages yet"}
                    </p>
                  </div>
                </Link>

                {/* Action Buttons */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      archiveConversationMutation.mutate({
                        id: conversation.id,
                        archived: !conversation.archived,
                      });
                    }}
                    data-testid={`button-archive-${conversation.id}`}
                  >
                    {conversation.archived ? (
                      <ArchiveRestore className="w-4 h-4" />
                    ) : (
                      <Archive className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (confirm(`Delete conversation with ${conversation.persona.name}?`)) {
                        deleteConversationMutation.mutate(conversation.id);
                      }
                    }}
                    data-testid={`button-delete-${conversation.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">No Conversations Yet</h2>
              <p className="text-sm text-muted-foreground max-w-sm">
                Start a conversation with one of the AI personas above
              </p>
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
